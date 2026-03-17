# Database Schema

## Users Collection
_id
username
email
password_hash
unique_id
created_at

## Friends Collection
_id
user_id
friend_id
created_at

## Messages Collection
_id
sender_id
receiver_id
message_text
file_url
timestamp
encrypted