import { verifyKey } from "discord-interactions";

export async function verifyDiscordRequest(request: Request, env: Env) {
	const signature = request.headers.get('x-signature-ed25519');
	const timestamp = request.headers.get('x-signature-timestamp');
	const body = await request.text();
	const isValidRequest =
		signature &&
		timestamp &&
		(await verifyKey(body, signature, timestamp, env.DISCORD_PUBLIC_KEY!));
	if (!isValidRequest) {
		return { isValid: false };
	}

	return { interaction: JSON.parse(body), isValid: true };

}

export async function sendDiscordMessage(token: string, channelId: string, content: string | null = null, embeds: any[] = []) {
	const url = `https://discord.com/api/v10/channels/${channelId}/messages`;

	const payload: any = {};
	if (content) payload.content = content;
	if (embeds.length > 0) payload.embeds = embeds;

	const response = await fetch(url, {
		method: 'POST',
		headers: {
			'Authorization': `Bot ${token}`,
			'Content-Type': 'application/json',
		},
		body: JSON.stringify(payload)
	});

	if (!response.ok) {
		const errorText = await response.text();
		throw new Error(`Discord API Error (${response.status}): ${errorText}`);
	}

	return response.json();
}

export async function verifyGitHubWebhook(request: Request, secret: string) {
	const signatureHeader = request.headers.get("x-hub-signature-256");

	if (!signatureHeader || !secret) {
		return { isValid: false, payload: null };
	}

	const bodyText = await request.text();

	const encoder = new TextEncoder();
	const key = await crypto.subtle.importKey(
		"raw",
		encoder.encode(secret),
		{ name: "HMAC", hash: "SHA-256" },
		false,
		["sign"]
	);

	const signatureBytes = await crypto.subtle.sign(
		"HMAC",
		key,
		encoder.encode(bodyText)
	);

	const expectedSignature = "sha256=" + Array.from(new Uint8Array(signatureBytes))
		.map((b) => b.toString(16).padStart(2, "0"))
		.join("");

	if (signatureHeader !== expectedSignature) {
		return { isValid: false, payload: null };
	}

	return { isValid: true, payload: JSON.parse(bodyText) };
}
