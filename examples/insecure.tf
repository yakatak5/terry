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

# Commented out the public bucket policy since it would be blocked by the public access settings
# If specific access is needed, it should be granted through more restrictive policies
# resource "aws_s3_bucket_policy" "public_bucket" {
#   bucket = aws_s3_bucket.public_bucket.id
#
#   policy = jsonencode({
#     Version = "2012-10-17"
#     Statement = [{
#       Sid       = "PublicReadGetObject"
#       Effect    = "Allow"
#       Principal = "*"
#       Action    = "s3:GetObject"
#       Resource  = "${aws_s3_bucket.public_bucket.arn}/*"
#     }]
#   })
#
#   depends_on = [aws_s3_bucket_public_access_block.public_bucket]
# }
