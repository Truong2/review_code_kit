import { MigrationInterface, QueryRunner } from 'typeorm';

export class Init1700000000000 implements MigrationInterface {
  async up(q: QueryRunner): Promise<void> {
    await q.query(`CREATE TABLE "users" ("id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "email" varchar(255) NOT NULL, "name" varchar(100) NOT NULL, "password" varchar(255) NOT NULL, CONSTRAINT "UQ_users_email" UNIQUE ("email"))`);
    await q.query(`CREATE TABLE "orders" ("id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "user_id" uuid NOT NULL, "status" varchar(20) NOT NULL DEFAULT 'pending', "total" numeric(12,2) NOT NULL, CONSTRAINT "CHK_orders_status" CHECK ("status" IN ('pending', 'paid', 'cancelled')))`);
    await q.query(`CREATE INDEX "IDX_orders_user_id" ON "orders" ("user_id")`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TABLE "orders"`);
    await q.query(`DROP TABLE "users"`);
  }
}
