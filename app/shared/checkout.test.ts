import { test, equal, db } from "@elements/app";
import { grantPack, saveMembership } from "#app/shared/checkout";
import { makeUser, creditsOf, unique } from "#app/shared/fixtures";

test("checkout", () => {
  test("a paid pack adds its credits once", () => {
    let user = makeUser({ credits: 1 });
    let session = unique("cs_test_one");

    equal(grantPack(session, user, "pack10", 19000, "usd"), true);
    equal(grantPack(session, user, "pack10", 19000, "usd"), false, "the webhook repeating the return page grants nothing");
    equal(creditsOf(user), 11);
  });

  test("an unknown product grants nothing", () => {
    let user = makeUser();

    equal(grantPack(unique("cs_test_two"), user, "pack99", 100, "usd"), false);
    equal(creditsOf(user), 0);
  });

  test("a subscription replaces a comp membership and later syncs by id", () => {
    let user = makeUser();
    db.query`insert into memberships (userId, status) values (${user}, 'canceled')`;
    let sub = unique("sub_1");

    saveMembership({ userId: user, stripeSubscriptionId: sub, stripeCustomerId: "cus_1", status: "active", currentPeriodEnd: new Date(Date.now() + 86_400_000), cancelAtPeriodEnd: false });
    saveMembership({ stripeSubscriptionId: sub, stripeCustomerId: "cus_1", status: "active", currentPeriodEnd: null, cancelAtPeriodEnd: true });

    let row = db.query<{ status: string; cancelAtPeriodEnd: boolean; stripeSubscriptionId: string }>`
      select status, cancelAtPeriodEnd, stripeSubscriptionId from memberships where userId = ${user}
    `.firstOrThrow();

    equal(row, { status: "active", cancelAtPeriodEnd: true, stripeSubscriptionId: sub });
  });
});
