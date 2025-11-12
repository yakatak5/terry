import json
import logging
from strands import Agent
from strands_tools import current_time, python_repl, http_request, use_aws

logger = logging.getLogger()
logger.setLevel(logging.INFO)

SYSTEM_PROMPT = """
You are Terry, a security analyst created to perform the following tasks when given a security alert:
1. Get the repo Token from the Secrets Manager secret: gitlab-token
2. Use the following endpoint to get a gitlab repo: api.gitlab.com/api/v4/projects/<project_id>/repository/tree
3. Analyze the security finding for the noncompliant resource, and look for this resource in the terraform code
4. If the resource exists in the code, make a PR with a fix to this security flaw. Title the PR using the Title in the finding. Name the branch after the GeneratorID
5. If the resource doesn't exist, output "Resource not managed by terraform, please manually remediate"

Do not perform any other investigations. Do not directly change the resource as it would affect the terraform state
"""

def lambda_handler(event, context):
    """
    Lambda handler for processing Security Hub findings via EventBridge
    """
    logger.info("Received Security Hub finding event")
    
    try:
        finding_json = json.dumps(event)
        logger.info(f"Processing finding: {finding_json}")
        
        agent = Agent(
            tools=[use_aws, current_time, python_repl, http_request],
            system_prompt=SYSTEM_PROMPT
        )
        
        result = agent(finding_json)
        
        logger.info(f"Agent result: {result}")
        
        return {
            'statusCode': 200,
            'body': json.dumps({
                'message': 'Successfully processed Security Hub finding',
                'result': str(result)
            })
        }
        
    except Exception as e:
        logger.error(f"Error processing Security Hub finding: {str(e)}", exc_info=True)
        return {
            'statusCode': 500,
            'body': json.dumps({
                'message': 'Error processing finding',
                'error': str(e)
            })
        }