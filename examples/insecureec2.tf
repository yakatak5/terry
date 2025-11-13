resource "aws_security_group" "insecure_sg" {
  name        = "web-server-sg"
  description = "Security group for web server with restricted SSH access"

  ingress {
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = ["10.0.0.0/16"] # Restricting SSH access to internal network
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name = "secure-sg-testing-terry"
  }
}


resource "aws_instance" "testing_terry" {
  ami           = "ami-0c55b159cbfafe1f0"
  instance_type = "t3.medium"
  
  vpc_security_group_ids = [aws_security_group.insecure_sg.id]

  tags = {
    Name = "testing-terry"
  }
}