export interface GitHubWorkflowPayload {
	action: 'requested' | 'in_progress' | 'completed';
	workflow_run: WorkflowRun;
	repository: Repository;
	sender: Sender;
}

export interface WorkflowRun {
	id: number;
	name: string;
	head_branch: string;
	head_sha: string;
	path: string;
	display_title: string;
	status: 'requested' | 'in_progress' | 'completed' | 'queued' | 'pending';
	conclusion: 'success' | 'failure' | 'neutral' | 'cancelled' | 'timed_out' | 'action_required' | 'stale' | 'skipped' | null;
	html_url: string;
	created_at: string;
	updated_at: string;
	actor: Sender;
}

export interface Repository {
	id: number;
	name: string;
	full_name: string;
	html_url: string;
	description: string | null;
	private: boolean;
}

export interface Sender {
	login: string;
	id: number;
	avatar_url: string;
	html_url: string;
	type: 'User' | 'Bot' | 'Organization';
}
