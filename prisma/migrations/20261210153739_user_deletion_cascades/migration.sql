-- Allow deleting users and remove records that cannot outlive their owners.
ALTER TABLE "transactions" DROP CONSTRAINT "transactions_user_id_fkey";
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "product_transactions" DROP CONSTRAINT "product_transactions_transaction_id_fkey";
ALTER TABLE "product_transactions" ADD CONSTRAINT "product_transactions_transaction_id_fkey"
    FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "entries" DROP CONSTRAINT "entries_user_id_fkey";
ALTER TABLE "entries" ADD CONSTRAINT "entries_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "decrees" DROP CONSTRAINT "decrees_creator_id_fkey";
ALTER TABLE "decrees" ADD CONSTRAINT "decrees_creator_id_fkey"
    FOREIGN KEY ("creator_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "votes" DROP CONSTRAINT "votes_decree_id_fkey";
ALTER TABLE "votes" ADD CONSTRAINT "votes_decree_id_fkey"
    FOREIGN KEY ("decree_id") REFERENCES "decrees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "votes" DROP CONSTRAINT "votes_user_id_fkey";
ALTER TABLE "votes" ADD CONSTRAINT "votes_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "messages" DROP CONSTRAINT "messages_sender_id_fkey";
ALTER TABLE "messages" ADD CONSTRAINT "messages_sender_id_fkey"
    FOREIGN KEY ("sender_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "messages" DROP CONSTRAINT "messages_receiver_id_fkey";
ALTER TABLE "messages" ADD CONSTRAINT "messages_receiver_id_fkey"
    FOREIGN KEY ("receiver_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
