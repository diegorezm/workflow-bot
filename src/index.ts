import { AutoRouter } from 'itty-router';
import { sendDiscordMessage, verifyDiscordRequest, verifyGitHubWebhook } from './utils';
import { InteractionResponseFlags, InteractionResponseType, InteractionType } from 'discord-interactions';
import { GitHubWorkflowPayload } from './github';

class JsonResponse extends Response {
	constructor(body?: any, init?: ResponseInit) {
		const jsonBody = JSON.stringify(body);

		init = init || {};

		// Safely merge headers without overwriting existing ones
		const headers = new Headers(init.headers);
		if (!headers.has('content-type')) {
			headers.set('content-type', 'application/json;charset=UTF-8');
		}

		init.headers = headers;

		super(jsonBody, init);
	}
}

const router = AutoRouter();

router.get('/', (req, env) => {
	return new Response("Hello!")
})

router.post("/webhook", async (req, env) => {
	const { isValid, payload } = await verifyGitHubWebhook(req, env.GITHUB_WEBHOOK_SECRET);

	if (!isValid || !payload) {
		return new Response("Unauthorized or invalid signature", { status: 401 });
	}

	if (!payload.workflow_run) {
		return new Response("Ignored", { status: 200 });
	}

	const action = payload.action;
	const run = payload.workflow_run;
	const repo = payload.repository;

	let color = 3447003;
	let statusText = "[STARTED] Workflow Started";

	if (action === "completed") {
		if (run.conclusion === "success") {
			color = 5763719;
			statusText = "[SUCCESS] Workflow Succeeded";
		} else if (run.conclusion === "failure") {
			color = 15548997;
			statusText = "[FAILURE] Workflow Failed";
		} else {
			color = 9807270;
			statusText = `[${run.conclusion?.toUpperCase()}] Workflow`;
		}
	}

	const embed = {
		title: statusText,
		url: run.html_url,
		description: `**${run.name}** triggered by \`${run.head_branch}\``,
		color: color,
		fields: [
			{ name: "Repository", value: repo.full_name, inline: true },
			{ name: "Commit", value: run.head_sha.substring(0, 7), inline: true }
		],
		footer: { text: "GitHub Actions Webhook" },
		timestamp: new Date().toISOString()
	};

	const token = env.BOT_TOKEN;
	const channelId = env.CHANNEL_ID;

	if (!token || !channelId) {
		return new Response("Missing env vars", { status: 500 });
	}

	try {
		await sendDiscordMessage(token, channelId, null, [embed]);
		return new Response("Processed");
	} catch (error: any) {
		return new Response(error.message, { status: 500 });
	}
})

router.post("/", async (req, env) => {
	const { isValid, interaction } = await verifyDiscordRequest(req, env)

	if (!isValid || !interaction) {
		return new Response('Bad request signature.', { status: 401 });
	}

	if (interaction.type === InteractionType.PING) {
		return new JsonResponse({
			type: InteractionResponseType.PONG,
		});
	}
})

const server = {
	verifyDiscordRequest,
	fetch: router.fetch,
};

export default server;
