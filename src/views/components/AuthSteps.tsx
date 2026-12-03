const steps = ["Credentials", "E-mail code"];

export default function AuthSteps({ current }: { current: 1 | 2 }) {
    return (
        <ol className="auth-steps" aria-label="Login steps">
            {steps.map((label, index) => {
                const number = index + 1;
                const state = number < current ? "done" : number === current ? "current" : "next";

                return (
                    <li
                        key={label}
                        className={`auth-step auth-step-${state}`}
                        aria-current={state === "current" ? "step" : undefined}
                    >
                        {label} ({{ done: "done", current: "in progress", next: "to come" }[state]})
                    </li>
                );
            })}
        </ol>
    );
}
