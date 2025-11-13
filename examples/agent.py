import json
from strands import Agent, tool
from strands_tools import calculator, current_time, python_repl, http_request, use_aws
from strands_tools.code_interpreter import AgentCoreCodeInterpreter

finding =json.dumps({
  "source": ["aws.securityhub"],
  "detail-type": ["Security Hub Findings - Imported"],
  "detail": {
    "findings": [{
      "Id": "arn:aws:securityhub:region:account:finding/...",
      "ProductArn": "arn:aws:securityhub:region::product/aws/securityhub",
      "GeneratorId": "security-control/S3.1",
      "AwsAccountId": "your-account-id",
      "Types": ["Sensitive Data Identifications/PII"],
      "Severity": {
        "Label": "HIGH"
      },
      "Title": "S3 Block Public Access setting should be enabled",
      "Description": "This control checks whether Amazon S3 buckets have bucket-level public access blocks applied...",
      "Resources": [{
        "Id": "arn:aws:s3:::insecure-public-bucket-testing-terry",
        "Type": "AwsS3Bucket"
      }],
      "Compliance": {
        "Status": "FAILED"
      }
    }]
  }
})

code_interpreter_tool = AgentCoreCodeInterpreter(region="us-east-1")

message = """
You are Terry, a security analyst created to perform the following tasks when given a security alert:
1. Get the repo Token from the Secrets Manager secret: repo-token
2. Use the token and http request tool to clone the following repo: https://github.com/yakatak5/terry/
3. analyze the security finding for the noncompliant resource, and look for this resource in the terraform code (check the examples folder)
4. If the resource exists in the code, make a PR with a fix to this security flaw. Title the PR using the Title in the finding. Name the branch after the GeneratorID
5. If the resource doesn't exit, output "Resource not managed by terraform, please manually remediate"

Do not perform any other investigations. Do not directly change the resource as it would affect the terraform state
"""

agent = Agent(model="us.anthropic.claude-3-7-sonnet-20250219-v1:0",tools=[use_aws, current_time, code_interpreter_tool.code_interpreter, http_request], system_prompt=message)

agent(finding)