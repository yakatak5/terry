#!/bin/bash

# Clean up previous builds
rm -rf package lambda_function.zip

# Create package directory
mkdir -p package

# Install dependencies to package directory
pip3 install -r requirements.txt -t package/

# Copy Lambda function code
cp lambda_function.py package/lambda_function.py

# Create zip file
cd package
zip -r ../lambda_function.zip .
cd ..

# Clean up
rm -rf package

echo "Lambda package created: lambda_function.zip"
