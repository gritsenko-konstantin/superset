import { type AuthProvider, COMPANY } from "@superset/shared/constants";
import { Button } from "@superset/ui/button";
import { Spinner } from "@superset/ui/spinner";
import { createFileRoute, Navigate } from "@tanstack/react-router";
import { FaGithub } from "react-icons/fa";
import { FcGoogle } from "react-icons/fc";
import { env } from "renderer/env.renderer";
import { track } from "renderer/lib/analytics";
import { electronTrpc } from "renderer/lib/electron-trpc";
import { SupersetLogo } from "./components/SupersetLogo";
import { useSessionRecovery } from "./hooks/useSessionRecovery";

export const Route = createFileRoute("/sign-in/")({
	component: SignInPage,
});

function SignInPage() {
	const signInMutation = electronTrpc.auth.signIn.useMutation();
	const enableLocalMode =
		electronTrpc.auth.enableLocalMode.useMutation();
	const { hasLocalToken, isPending, session } = useSessionRecovery();
	const { data: isLocalMode = false } = electronTrpc.auth.getLocalMode.useQuery();

	// Dev bypass or local mode: skip sign-in entirely
	if (env.SKIP_ENV_VALIDATION || isLocalMode) {
		return <Navigate to="/workspace" replace />;
	}

	// Show loading while session is being fetched
	if (isPending) {
		return (
			<div className="flex h-screen w-screen items-center justify-center bg-background">
				<Spinner className="size-8" />
			</div>
		);
	}

	// If already signed in, redirect to workspace
	if (session?.user) {
		return <Navigate to="/workspace" replace />;
	}

	const signIn = (provider: AuthProvider) => {
		track("auth_started", { provider });
		signInMutation.mutate({ provider });
	};

	const handleLocalMode = () => {
		track("local_mode_enabled");
		enableLocalMode.mutate(undefined, {
			onSuccess: () => {
				// Navigate away — layout will pick up local mode on next render
				window.location.href = "/";
			},
		});
	};

	const isBusy = signInMutation.isPending || enableLocalMode.isPending;

	return (
		<div className="flex flex-col h-full w-full bg-background">
			<div className="h-12 w-full drag shrink-0" />

			<div className="flex flex-1 items-center justify-center">
				<div className="flex flex-col items-center w-full max-w-md px-8">
					<div className="mb-8">
						<SupersetLogo className="h-12 w-auto" />
					</div>

					<div className="text-center mb-8">
						<h1 className="text-xl font-semibold text-foreground mb-2">
							Welcome to Superset
						</h1>
						<p className="text-sm text-muted-foreground">
							{hasLocalToken
								? "Restoring your session"
								: "Sign in to get started"}
						</p>
					</div>

					<div className="flex flex-col gap-3 w-full max-w-xs">
						<Button
							variant="outline"
							size="lg"
							onClick={() => signIn("github")}
							className="w-full gap-3"
							disabled={isBusy}
						>
							<FaGithub className="size-5" />
							Continue with GitHub
						</Button>

						<Button
							variant="outline"
							size="lg"
							onClick={() => signIn("google")}
							className="w-full gap-3"
							disabled={isBusy}
						>
							<FcGoogle className="size-5" />
							Continue with Google
						</Button>
					</div>

					<div className="relative w-full max-w-xs my-6">
						<div className="absolute inset-0 flex items-center">
							<span className="w-full border-t" />
						</div>
						<div className="relative flex justify-center text-xs uppercase">
							<span className="bg-background px-2 text-muted-foreground">
								or
							</span>
						</div>
					</div>

					<div className="w-full max-w-xs">
						<Button
							variant="ghost"
							size="lg"
							onClick={handleLocalMode}
							className="w-full"
							disabled={isBusy}
						>
							Continue without account
						</Button>
						<p className="mt-2 text-xs text-muted-foreground/60 text-center">
							Local mode: terminals, editor, and git work offline.
							Cloud features (tasks, automations, AI chat) require an
							account.
						</p>
					</div>

					<p className="mt-6 text-xs text-muted-foreground/70 text-center max-w-xs">
						By signing in, you agree to our{" "}
						<a
							href={COMPANY.TERMS_URL}
							target="_blank"
							rel="noopener noreferrer"
							className="underline hover:text-muted-foreground transition-colors"
						>
							Terms of Service
						</a>{" "}
						and{" "}
						<a
							href={COMPANY.PRIVACY_URL}
							target="_blank"
							rel="noopener noreferrer"
							className="underline hover:text-muted-foreground transition-colors"
						>
							Privacy Policy
						</a>
						.
					</p>
				</div>
			</div>
		</div>
	);
}
