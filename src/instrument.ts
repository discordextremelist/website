import * as Sentry from "@sentry/node";
import { nodeProfilingIntegration } from "@sentry/profiling-node";
import settings from "../settings.json" with { type: "json" };

// Values with these in their names can identify someone.
const redacted = { deny: ["forwarded", "-ip", "remote-", "via", "-user"] };

if (!settings.website.dev) {
    Sentry.init({
        dsn: settings.secrets.sentry,
        integrations: [nodeProfilingIntegration()],
        release: "website@" + process.env.npm_package_version,
        environment: "production",
        // Sentry collects much more than this unless it's told not to.
        dataCollection: {
            userInfo: false,
            cookies: redacted,
            httpHeaders: { request: redacted, response: redacted },
            httpBodies: [],
            // Discord sends people back with a login code and state in the URL
            urlQueryParams: { deny: [...redacted.deny, "code", "state"] },
            databaseQueryData: false,
            genAI: { inputs: false, outputs: false },
            graphQL: { document: true, variables: false },
            queues: false,
            frameContextLines: 7
        },
        // Tracing
        tracesSampleRate: 0.1, // Capture 10% of the transactions
        // One in ten processes profiles every transaction it captures
        profileSessionSampleRate: 0.1,
        profileLifecycle: "trace"
    });
}
