type StepsProps = {
    name: string;
    label: string;
    steps: string[];
    // À partir de 1 ; au-delà du nombre d'étapes, tout est terminé.
    current: number;
    // L'état « (terminé) » reste lu par les lecteurs d'écran mais n'est pas affiché.
    hideState?: boolean;
};

export default function Steps({ name, label, steps, current, hideState = false }: StepsProps) {
    return (
        <ol className={`${name}-steps`} aria-label={label}>
            {steps.map((step, index) => {
                const number = index + 1;
                const state = number < current ? "done" : number === current ? "current" : "next";

                return (
                    <li
                        key={step}
                        className={`${name}-step ${name}-step-${state}`}
                        aria-current={state === "current" ? "step" : undefined}
                    >
                        {step}{" "}
                        <span
                            className={`${name}-step-state${hideState ? " visually-hidden" : ""}`}
                        >
                            ({{ done: "terminé", current: "en cours", next: "à venir" }[state]})
                        </span>
                    </li>
                );
            })}
        </ol>
    );
}
