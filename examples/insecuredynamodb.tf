resource "aws_dynamodb_table" "test_terry_table" {
  name           = "test-terry-table"
  billing_mode   = "PAY_PER_REQUEST"
  hash_key       = "id"

  attribute {
    name = "id"
    type = "S"
  }

  # INSECURE: Deletion protection is disabled (or omitted)
  # This will trigger DynamoDB.6 Security Hub finding
  deletion_protection_enabled = false

  # Optional: Point-in-time recovery (for DynamoDB.2)
  point_in_time_recovery {
    enabled = true
  }

  # Optional: Server-side encryption
  server_side_encryption {
    enabled = true
  }

  tags = {
    Name        = "test-terry-table"
    Environment = "production"
    ManagedBy   = "terraform"
    Owner       = "terry"
  }
}

# Outputs
output "table_name" {
  description = "Name of the DynamoDB table"
  value       = aws_dynamodb_table.test_terry_table.name
}

output "table_arn" {
  description = "ARN of the DynamoDB table"
  value       = aws_dynamodb_table.test_terry_table.arn
}

output "table_id" {
  description = "ID of the DynamoDB table"
  value       = aws_dynamodb_table.test_terry_table.id
}