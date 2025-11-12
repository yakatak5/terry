import * as path from 'path';
import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as logs from 'aws-cdk-lib/aws-logs';
import * as secretsmanager from 'aws-cdk-lib/aws-secretsmanager';
import { Construct } from 'constructs';
import { Duration } from 'aws-cdk-lib';

export class AgentLambdaStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // Get GitHub token from context or environment
    const githubTokenValue = this.node.tryGetContext('githubToken') || process.env.GITHUB_TOKEN;

    // Create Secrets Manager secret for GitHub token
    const githubToken = new secretsmanager.Secret(this, 'RepoToken', {
      secretName: 'repo-token',
      description: 'repo API token',
      secretStringValue: githubTokenValue
        ? cdk.SecretValue.unsafePlainText(githubTokenValue)
        : undefined,
    });

    // Create IAM role for Lambda
    const lambdaRole = new iam.Role(this, 'LambdaRole', {
      roleName: 'security-hub-lambda-role',
      assumedBy: new iam.ServicePrincipal('lambda.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('service-role/AWSLambdaBasicExecutionRole'),
      ],
    });

    // Add Secrets Manager permissions
    lambdaRole.addToPolicy(
      new iam.PolicyStatement({
        effect: iam.Effect.ALLOW,
        actions: ['secretsmanager:GetSecretValue'],
        resources: [githubToken.secretArn],
      })
    );

    // Add Bedrock permissions
    lambdaRole.addToPolicy(
      new iam.PolicyStatement({
        actions: ['bedrock:InvokeModel', 'bedrock:InvokeModelWithResponseStream'],
        resources: ['*'],
      })
    );

    // Create CloudWatch Log Group
    const logGroup = new logs.LogGroup(this, 'LambdaLogs', {
      logGroupName: '/aws/lambda/security-hub-processor',
      retention: logs.RetentionDays.ONE_WEEK,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // Create a lambda layer with dependencies using CDK bundling
    const dependenciesLayer = new lambda.LayerVersion(this, 'DependenciesLayer', {
      code: lambda.Code.fromAsset(path.join(__dirname, 'layer-source'), {
        bundling: {
          image: lambda.Runtime.PYTHON_3_11.bundlingImage,
          platform: 'linux/arm64',
          command: [
            'bash',
            '-c',
            'pip install -r requirements.txt -t /asset-output/python && cp -r /asset-input/. /asset-output/python/',
          ],
        },
      }),
      compatibleRuntimes: [lambda.Runtime.PYTHON_3_11],
      description: 'Dependencies needed for agent-based lambda',
    });

    // Define the Lambda function
    const terryFunction = new lambda.Function(this, 'SecurityHubProcessor', {
      runtime: lambda.Runtime.PYTHON_3_11,
      functionName: 'security-hub-processor',
      handler: 'lambda_function.lambda_handler',
      code: lambda.Code.fromAsset(path.join(__dirname, 'lambda-source')),
      timeout: Duration.minutes(5),
      memorySize: 512,
      layers: [dependenciesLayer],
      architecture: lambda.Architecture.ARM_64,
      role: lambdaRole,
      logGroup: logGroup,
      environment: {
        LOG_LEVEL: 'INFO',
        BYPASS_TOOL_CONSENT: 'true',
        PYTHON_REPL_PERSISTENCE_DIR: '/tmp/repl_state',
      },
    });
  }
}