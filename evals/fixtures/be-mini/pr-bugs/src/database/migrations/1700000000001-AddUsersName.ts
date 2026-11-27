import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddUsersName1700000000001 implements MigrationInterface {
  async up(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE "orders" DROP CONSTRAINT "CHK_orders_status"`);
    await q.query(`CREATE INDEX "IDX_users_name" ON "users" ("name")`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP INDEX "IDX_users_name"`);
    await q.query(`ALTER TABLE "orders" ADD CONSTRAINT "CHK_orders_status" CHECK ("status" IN ('pending', 'paid', 'cancelled'))`);
  }
}
