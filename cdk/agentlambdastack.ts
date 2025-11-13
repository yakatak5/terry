import * as path from 'path';
import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as logs from 'aws-cdk-lib/aws-logs';
import * as secretsmanager from 'aws-cdk-lib/aws-secretsmanager';
import * as events from 'aws-cdk-lib/aws-events';
import * as targets from 'aws-cdk-lib/aws-events-targets';
import { Construct } from 'constructs';
import { Duration } from 'aws-cdk-lib';

export class AgentLambdaStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    //secrets manager with repo token - use GITHUB_TOKEN as env variable
    const githubTokenValue = this.node.tryGetContext('githubToken') || process.env.GITHUB_TOKEN;
    const githubToken = new secretsmanager.Secret(this, 'RepoToken', {
      secretName: 'repo-token',
      description: 'repo API token',
      secretStringValue: githubTokenValue
        ? cdk.SecretValue.unsafePlainText(githubTokenValue)
        : undefined,
    });

    //lambda IAM role and CW monitoring group
    const lambdaRole = new iam.Role(this, 'LambdaRole', {
      roleName: 'security-hub-lambda-role',
      assumedBy: new iam.ServicePrincipal('lambda.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('service-role/AWSLambdaBasicExecutionRole'),
      ],
    });


    lambdaRole.addToPolicy(
      new iam.PolicyStatement({
        effect: iam.Effect.ALLOW,
        actions: ['secretsmanager:GetSecretValue'],
        resources: [githubToken.secretArn],
      })
    );


    lambdaRole.addToPolicy(
      new iam.PolicyStatement({
        actions: ['bedrock:InvokeModel', 'bedrock:InvokeModelWithResponseStream'],
        resources: ['*'],
      })
    );

    const logGroup = new logs.LogGroup(this, 'LambdaLogs', {
      logGroupName: '/aws/lambda/security-hub-processor',
      retention: logs.RetentionDays.ONE_WEEK,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    //lambda function with layer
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

    //EventBridge config from SecurityHub to Lambda
    const securityHubBus = new events.EventBus(this, 'SecurityHubBus', {
      eventBusName: 'security-hub-eventbridge',
    });

    const securityHubRule = new events.Rule(this, 'SecurityHubRule', {
      ruleName: 'security-hub-findings-rule',
      description: 'Event rule to trigger agent for Security Hub findings',
      eventBus: securityHubBus,
      eventPattern: {
        source: ['aws.securityhub'],
        detailType: ['Security Hub Findings - Imported'],
        detail: {
          findings: {
            //TODO: Make this a variable for modular finding contorol
            Severity: {
              Label: ['CRITICAL'],
            },
          },
        },
      },
      enabled: false, // TODO: Enable when ready to use
    });


    securityHubRule.addTarget(new targets.LambdaFunction(terryFunction));
  }
}