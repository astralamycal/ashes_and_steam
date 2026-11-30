# Untitled Diagram documentation
## Summary

- [Introduction](#introduction)
- [Database Type](#database-type)
- [Table Structure](#table-structure)
	- [users](#users)
	- [products](#products)
	- [transactions](#transactions)
	- [events](#events)
	- [entries](#entries)
	- [decrees](#decrees)
	- [votes](#votes)
	- [cuivre_value](#cuivre_value)
- [Relationships](#relationships)
- [Database Diagram](#database-diagram)

## Introduction

## Database type

- **Database system:** PostgreSQL
## Table structure

### users

| Name         | Type         | Settings                       | References | Note |
| ------------ | ------------ | ------------------------------ | ---------- | ---- |
| **id**       | INTEGER      | 🔑 PK, not null, autoincrement |            |      |
| **role**     | VARCHAR(255) | not null                       |            |      |
| **username** | VARCHAR(255) | not null, unique               |            |      |
| **email**    | VARCHAR(255) | not null, unique               |            |      |
| **password** | VARCHAR(255) | not null                       |            |      |
| **wallet**   | NUMERIC      | not null                       |            |      | 


### products

| Name            | Type         | Settings                       | References | Note |
| --------------- | ------------ | ------------------------------ | ---------- | ---- |
| **id**          | INTEGER      | 🔑 PK, not null, autoincrement |            |      |
| **name**        | VARCHAR(255) | not null, unique               |            |      |
| **description** | VARCHAR(255) | not null                       |            |      |
| **unit_price**  | NUMERIC      | not null                       |            |      | 


### transactions

| Name                  | Type    | Settings                       | References                          | Note |
| --------------------- | ------- | ------------------------------ | ----------------------------------- | ---- |
| **id**                | INTEGER | 🔑 PK, not null, autoincrement |                                     |      |
| **buyer_id**          | INTEGER | not null                       | fk_transactions_buyer_id_users      |      |
| **product_id**        | INTEGER | not null                       | fk_transactions_product_id_products |      |
| **transaction_value** | NUMERIC | not null                       |                                     |      | 


### events

| Name           | Type         | Settings                       | References | Note |
| -------------- | ------------ | ------------------------------ | ---------- | ---- |
| **id**         | INTEGER      | 🔑 PK, not null, autoincrement |            |      |
| **event_name** | VARCHAR(255) | not null                       |            |      |
| **quarter**    | INTEGER      | null                           |            |      | 


### entries

| Name         | Type         | Settings                       | References                 | Note |
| ------------ | ------------ | ------------------------------ | -------------------------- | ---- |
| **id**       | INTEGER      | 🔑 PK, not null, autoincrement |                            |      |
| **user_id**  | INTEGER      | not null, unique               | fk_entries_user_id_users   |      |
| **notes**    | VARCHAR(255) | not null                       |                            |      |
| **quarter**  | INTEGER      | not null                       | fk_entries_quarter_events  |      |
| **event_id** | INTEGER      | not null                       | fk_entries_event_id_events |      | 


### decrees

| Name            | Type         | Settings                       | References | Note |
| --------------- | ------------ | ------------------------------ | ---------- | ---- |
| **id**          | INTEGER      | 🔑 PK, not null, autoincrement |            |      |
| **title**       | VARCHAR(255) | not null                       |            |      |
| **description** | VARCHAR(255) | not null                       |            |      |
| **open**        | BOOLEAN      | not null                       |            |      | 


### votes

| Name          | Type    | Settings                       | References                 | Note |
| ------------- | ------- | ------------------------------ | -------------------------- | ---- |
| **id**        | INTEGER | 🔑 PK, not null, autoincrement |                            |      |
| **user_id**   | INTEGER | not null                       | fk_votes_user_id_users     |      |
| **decree_id** | INTEGER | not null                       | fk_votes_decree_id_decrees |      |
| **endorses**  | BOOLEAN | null                           |                            |      | 


### cuivre_value

| Name              | Type    | Settings                       | References | Note |
| ----------------- | ------- | ------------------------------ | ---------- | ---- |
| **id**            | INTEGER | 🔑 PK, not null, autoincrement |            |      |
| **base_value**    | NUMERIC | not null                       |            |      |
| **multiplicator** | NUMERIC | null                           |            |      | 


## Relationships

- **transactions to users**: many_to_one
- **transactions to products**: many_to_one
- **entries to events**: many_to_one
- **entries to events**: one_to_one
- **entries to users**: one_to_one
- **votes to users**: many_to_one
- **votes to decrees**: many_to_one

## Database Diagram

```mermaid
erDiagram
	transactions }o--|| users : references
	transactions }o--|| products : references
	entries }o--|| events : references
	entries ||--|| events : references
	entries ||--|| users : references
	votes }o--|| users : references
	votes }o--|| decrees : references

	users {
		INTEGER id
		VARCHAR(255) role
		VARCHAR(255) username
		VARCHAR(255) email
		VARCHAR(255) password
		NUMERIC wallet
	}

	products {
		INTEGER id
		VARCHAR(255) name
		VARCHAR(255) description
		NUMERIC unit_price
	}

	transactions {
		INTEGER id
		INTEGER buyer_id
		INTEGER product_id
		NUMERIC transaction_value
	}

	events {
		INTEGER id
		VARCHAR(255) event_name
		INTEGER quarter
	}

	entries {
		INTEGER id
		INTEGER user_id
		VARCHAR(255) notes
		INTEGER quarter
		INTEGER event_id
	}

	decrees {
		INTEGER id
		VARCHAR(255) title
		VARCHAR(255) description
		BOOLEAN open
	}

	votes {
		INTEGER id
		INTEGER user_id
		INTEGER decree_id
		BOOLEAN endorses
	}

	cuivre_value {
		INTEGER id
		NUMERIC base_value
		NUMERIC multiplicator
	}
```