export interface GitHubRepositoryResponse {
	default_branch?: string;
	message?: string;
}

export interface GitHubReleaseResponse {
	tag_name?: string;
	message?: string;
}

export interface GitHubWorkflowDispatchResponse {
	workflow_run_id?: number;
	html_url?: string;
	message?: string;
}

export interface UpdateConfigurationItem {
	configured: boolean;
	name: "GITHUB_UPDATE_REPO" | "GITHUB_UPDATE_TOKEN";
}

export interface UpdateDispatchConfig {
	repository: string;
	ref?: string;
	token: string;
}

export type UpdateChannel = "release" | "commit";

export interface GitHubCompareResponse {
	behind_by?: number;
	base_commit?: { sha?: string };
	message?: string;
}

export interface UpdateStatus {
	managedDeployment?: boolean;
	deploymentState?: "current" | "different" | "unknown";
	deployedCommit?: string;
	latestCommit?: string;
	statusMessage?: string;
	branch?: string;
	channel?: UpdateChannel;
	commitsBehind?: number;
	targetCommit?: string;
	targetTag?: string;
	autoUpdate?: boolean;
	available?: boolean;
	configuration: UpdateConfigurationItem[];
	configured: boolean;
	currentVersion: string;
	repository?: string;
	targetVersion?: string;
}
