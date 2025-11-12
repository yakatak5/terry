#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib';
import { AgentLambdaStack } from './agentlambdastack';

const app = new cdk.App();
new AgentLambdaStack(app, 'TerryAgentStack', {
  env: {
    region: 'us-east-1',
  },
});
