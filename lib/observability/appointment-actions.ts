import * as Sentry from "@sentry/nextjs";

export async function withMedCareActionInstrumentation<T>(
  actionName: string,
  action: () => Promise<T>
): Promise<T> {
  return await Sentry.withServerActionInstrumentation(
    actionName,
    { recordResponse: false },
    action
  );
}

export function captureSanitizedActionFailure(actionName: string) {
  Sentry.withScope((scope) => {
    scope.setTag("medcare.server_action", actionName);
    scope.setLevel("error");
    // Do not attach the original Supabase error or action inputs; they may contain user data.
    Sentry.captureException(new Error("Unexpected MedCare server action failure"));
  });
}
