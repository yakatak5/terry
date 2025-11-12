#!/bin/bash

set -e

#Clean up
rm -rf packaging
mkdir -p packaging/python
mkdir -p packaging/app

echo "Installing dependencies for layer..."
pip3 install -r requirements.txt -t packaging/python --python-version 3.11 --platform manylinux2014_aarch64 --only-binary=:all:
echo "Creating dependencies.zip..."
cd packaging
zip -r dependencies.zip python/
cd ..

echo "Creating app.zip..."
cp lambda_function.py packaging/app/
cd packaging/app
zip -r ../app.zip .
cd ../..

echo "Packaging complete!"
echo "  - packaging/dependencies.zip (Lambda Layer)"
echo "  - packaging/app.zip (Lambda Function)"
