# Database Schema

## Summary

- [Database Type](#database-type)
- [Enums](#enums)
- [Table Structure](#table-structure)
- [Relationships](#relationships)
- [Database Diagram](#database-diagram)

## Database Type

- **Database system:** PostgreSQL

## Enums

### ROLES

- `User`
- `Editor`
- `Admin`

### Type

- `INFO`
- `WARNING`
- `ERROR`

## Table Structure

### users

| Name            | Type          | Settings                       | References                       | Note |
| --------------- | ------------- | ------------------------------ | -------------------------------- | ---- |
| **id**          | INTEGER       | 🔑 PK, not null, autoincrement |                                  |      |
| **role**        | ROLES         | not null, default `User`       |                                  |      |
| **username**    | VARCHAR       | not null, unique               |                                  |      |
| **email**       | VARCHAR       | not null, unique               |                                  |      |
| **password**    | VARCHAR       | not null                       |                                  |      |
| **wallet**      | NUMERIC(10,2) | nullable, default `10.00`      |                                  |      |
| **promoCodeId** | INTEGER       | not null                       | fk_users_promoCodeId_promo_codes |      |

### products

| Name            | Type          | Settings                       | References | Note |
| --------------- | ------------- | ------------------------------ | ---------- | ---- |
| **id**          | INTEGER       | 🔑 PK, not null, autoincrement |            |      |
| **name**        | VARCHAR       | not null, unique               |            |      |
| **description** | VARCHAR       | not null                       |            |      |
| **unit_price**  | NUMERIC(10,2) | not null                       |            |      |
| **stock**       | INTEGER       | not null                       |            |      |
| **image_url**   | VARCHAR       | not null                       |            |      |
| **like**        | INTEGER       | not null, default `0`          |            |      |
| **vue**         | INTEGER       | not null, default `0`          |            |      |

### transactions

| Name            | Type          | Settings                            | References                   | Note |
| --------------- | ------------- | ----------------------------------- | ---------------------------- | ---- |
| **id**          | INTEGER       | 🔑 PK, not null, autoincrement      |                              |      |
| **userId**      | INTEGER       | not null                            | fk_transactions_userId_users |      |
| **total_price** | NUMERIC(10,2) | not null                            |                              |      |
| **date**        | TIMESTAMP     | not null, default current timestamp |                              |      |

### product_transactions

| Name              | Type    | Settings                       | References                                         | Note |
| ----------------- | ------- | ------------------------------ | -------------------------------------------------- | ---- |
| **id**            | INTEGER | 🔑 PK, not null, autoincrement |                                                    |      |
| **transactionId** | INTEGER | not null                       | fk_product_transactions_transactionId_transactions |      |
| **productId**     | INTEGER | not null                       | fk_product_transactions_productId_products         |      |
| **quantity**      | INTEGER | not null                       |                                                    |      |

### event

| Name      | Type      | Settings                            | References | Note |
| --------- | --------- | ----------------------------------- | ---------- | ---- |
| **id**    | INTEGER   | 🔑 PK, not null, autoincrement      |            |      |
| **title** | VARCHAR   | not null                            |            |      |
| **date**  | TIMESTAMP | not null, default current timestamp |            |      |

### entries

| Name        | Type      | Settings                            | References               | Note |
| ----------- | --------- | ----------------------------------- | ------------------------ | ---- |
| **id**      | INTEGER   | 🔑 PK, not null, autoincrement      |                          |      |
| **eventId** | INTEGER   | not null                            | fk_entries_eventId_event |      |
| **userId**  | INTEGER   | not null                            | fk_entries_userId_users  |      |
| **notes**   | VARCHAR   | not null                            |                          |      |
| **date**    | TIMESTAMP | not null, default current timestamp |                          |      |

### decrees

| Name            | Type      | Settings                       | References                 | Note |
| --------------- | --------- | ------------------------------ | -------------------------- | ---- |
| **id**          | INTEGER   | 🔑 PK, not null, autoincrement |                            |      |
| **title**       | VARCHAR   | not null                       |                            |      |
| **creatorId**   | INTEGER   | not null                       | fk_decrees_creatorId_users |      |
| **description** | VARCHAR   | not null                       |                            |      |
| **expiration**  | TIMESTAMP | not null                       |                            |      |
| **open**        | BOOLEAN   | not null, default `true`       |                            |      |

### votes

| Name         | Type    | Settings                       | References                | Note |
| ------------ | ------- | ------------------------------ | ------------------------- | ---- |
| **id**       | INTEGER | 🔑 PK, not null, autoincrement |                           |      |
| **decreeId** | INTEGER | not null                       | fk_votes_decreeId_decrees |      |
| **userId**   | INTEGER | not null                       | fk_votes_userId_users     |      |
| **vote**     | BOOLEAN | not null                       |                           |      |

### copper_values

| Name      | Type          | Settings                            | References | Note |
| --------- | ------------- | ----------------------------------- | ---------- | ---- |
| **id**    | INTEGER       | 🔑 PK, not null, autoincrement      |            |      |
| **value** | NUMERIC(10,2) | not null                            |            |      |
| **trend** | NUMERIC(10,2) | not null                            |            |      |
| **date**  | TIMESTAMP     | not null, default current timestamp |            |      |

### two_factor_auth

| Name           | Type      | Settings                            | References                      | Note |
| -------------- | --------- | ----------------------------------- | ------------------------------- | ---- |
| **id**         | INTEGER   | 🔑 PK, not null, autoincrement      |                                 |      |
| **userId**     | INTEGER   | not null                            | fk_two_factor_auth_userId_users |      |
| **code**       | VARCHAR   | not null                            |                                 |      |
| **enabled**    | BOOLEAN   | not null, default `false`           |                                 |      |
| **expiration** | TIMESTAMP | not null                            |                                 |      |
| **date**       | TIMESTAMP | not null, default current timestamp |                                 |      |

### promo_codes

| Name           | Type          | Settings                       | References | Note |
| -------------- | ------------- | ------------------------------ | ---------- | ---- |
| **id**         | INTEGER       | 🔑 PK, not null, autoincrement |            |      |
| **code**       | VARCHAR       | not null, unique               |            |      |
| **discount**   | NUMERIC(10,2) | not null                       |            |      |
| **expiration** | TIMESTAMP     | not null                       |            |      |
| **active**     | BOOLEAN       | not null, default `true`       |            |      |

### messages

| Name           | Type      | Settings                            | References                   | Note |
| -------------- | --------- | ----------------------------------- | ---------------------------- | ---- |
| **id**         | INTEGER   | 🔑 PK, not null, autoincrement      |                              |      |
| **senderId**   | INTEGER   | not null                            | fk_messages_senderId_users   |      |
| **receiverId** | INTEGER   | nullable                            | fk_messages_receiverId_users |      |
| **content**    | VARCHAR   | not null                            |                              |      |
| **createdAt**  | TIMESTAMP | not null, default current timestamp |                              |      |

## Relationships

- `users.promoCodeId` → `promo_codes.id`: many-to-one (`UsedPromoCode`)
- `promo_codes.authorized_users` ↔ `users.authorized_code`: many-to-many (`AuthorizedCodes`)
- `transactions.userId` → `users.id`: many-to-one
- `product_transactions.transactionId` → `transactions.id`: many-to-one
- `product_transactions.productId` → `products.id`: many-to-one
- `entries.eventId` → `event.id`: many-to-one
- `entries.userId` → `users.id`: many-to-one
- `decrees.creatorId` → `users.id`: many-to-one
- `votes.decreeId` → `decrees.id`: many-to-one
- `votes.userId` → `users.id`: many-to-one
- `two_factor_auth.userId` → `users.id`: many-to-one
- `messages.senderId` → `users.id`: many-to-one (`SentMessages`)
- `messages.receiverId` → `users.id`: many-to-one (`ReceivedMessages`)

## Database Diagram

```mermaid
erDiagram
	users }o--|| promo_codes : uses
	promo_codes }o--o{ users : authorizes
	transactions }o--|| users : belongs_to
	product_transactions }o--|| transactions : references
	product_transactions }o--|| products : references
	entries }o--|| event : references
	entries }o--|| users : belongs_to
	decrees }o--|| users : created_by
	votes }o--|| decrees : references
	votes }o--|| users : cast_by
	two_factor_auth }o--|| users : belongs_to
	messages }o--|| users : sent_by
	messages }o--o| users : received_by

	users {
		INTEGER id PK
		ROLES role
		VARCHAR username UK
		VARCHAR email UK
		VARCHAR password
		NUMERIC wallet
		INTEGER promoCodeId FK
	}

	promo_codes {
		INTEGER id PK
		VARCHAR code UK
		NUMERIC discount
		TIMESTAMP expiration
		BOOLEAN active
	}

	products {
		INTEGER id PK
		VARCHAR name UK
		VARCHAR description
		NUMERIC unit_price
		INTEGER stock
		VARCHAR image_url
		INTEGER like
		INTEGER vue
	}

	transactions {
		INTEGER id PK
		INTEGER userId FK
		NUMERIC total_price
		TIMESTAMP date
	}

	product_transactions {
		INTEGER id PK
		INTEGER transactionId FK
		INTEGER productId FK
		INTEGER quantity
	}

	event {
		INTEGER id PK
		VARCHAR title
		TIMESTAMP date
	}

	entries {
		INTEGER id PK
		INTEGER eventId FK
		INTEGER userId FK
		VARCHAR notes
		TIMESTAMP date
	}

	decrees {
		INTEGER id PK
		VARCHAR title
		INTEGER creatorId FK
		VARCHAR description
		TIMESTAMP expiration
		BOOLEAN open
	}

	votes {
		INTEGER id PK
		INTEGER decreeId FK
		INTEGER userId FK
		BOOLEAN vote
	}

	copper_values {
		INTEGER id PK
		NUMERIC value
		NUMERIC trend
		TIMESTAMP date
	}

	two_factor_auth {
		INTEGER id PK
		INTEGER userId FK
		VARCHAR code
		BOOLEAN enabled
		TIMESTAMP expiration
		TIMESTAMP date
	}

	messages {
		INTEGER id PK
		INTEGER senderId FK
		INTEGER receiverId FK
		VARCHAR content
		TIMESTAMP createdAt
	}
```
