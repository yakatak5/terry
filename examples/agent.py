import json
from strands import Agent, tool
from strands_tools import calculator, current_time, python_repl, http_request, use_aws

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

message = """
You are Terry, a bot created to perform the following tasks when given a security alert:
1. Get the repo Token from the Secrets Manager secret: github-token
2. Use the following endpoint to get a github repo:api.github.com/repos/yakatak5/terry/contents
3. analyze the security finding for the noncompliant resource, and look for this resource in the terraform code
4. If the resource exists in the code, make a PR with a fix to this security flaw. Title the PR using the Title in the finding. Name the branch after the GeneratorID
5. If the resource doesn't exit, output "Resource not managed by terraform, please manually remediate"

Do not perform any other investigations. Do not directly change the resource as it would affect the terraform state
"""

agent = Agent(tools=[use_aws, current_time, python_repl, http_request] system_prompt=message)

# Ask the agent a question that uses the available tools

agent(finding)