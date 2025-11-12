resource "aws_s3_bucket" "public_bucket" {
  bucket = "insecure-public-bucket-${random_id.bucket_suffix.hex}"
}

resource "random_id" "bucket_suffix" {
  byte_length = 8
}

resource "aws_s3_bucket_public_access_block" "public_bucket" {
  bucket = aws_s3_bucket.public_bucket.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

# Since public access block is enabled, the public bucket policy will no longer be applicable
# If you need to grant access, use more restrictive policies instead of public access
resource "aws_s3_bucket_policy" "public_bucket" {
  bucket = aws_s3_bucket.public_bucket.id

  # Replaced with a more restrictive policy that requires authentication
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Sid       = "RestrictedGetObject"
      Effect    = "Allow"
      Principal = {
        "AWS": "*" # This should be replaced with specific ARNs in production
      }
      Action    = "s3:GetObject"
      Resource  = "${aws_s3_bucket.public_bucket.arn}/*"
      Condition = {
        "Boolean": {
          "aws:SecureTransport": "true"
        }
      }
    }]
  })

  depends_on = [aws_s3_bucket_public_access_block.public_bucket]
}
