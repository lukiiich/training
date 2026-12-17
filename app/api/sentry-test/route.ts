export async function GET() {
  if (process.env.NODE_ENV !== "development" || process.env.SENTRY_TEST_MODE !== "true") {
    return new Response("Not Found", { status: 404 });
  }

  throw new Error("Sentry test event from local development");
}
