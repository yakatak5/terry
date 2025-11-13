resource "aws_s3_bucket" "public_bucket" {
  bucket = "insecure-public-bucket-testing-terry"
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

# Since public access is now blocked, this policy would be ineffective
# Commenting out the public policy as it is no longer needed
# To restrict access, you should consider a more restrictive policy if needed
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
