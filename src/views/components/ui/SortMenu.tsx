import { useId, useRef, useState, type FocusEvent, type KeyboardEvent } from "react";

type SortMenuProps = {
    label: string;
    options: { value: string; label: string }[];
    value: string;
    onChange: (value: string) => void;
};

// Menu déroulant à la souris et au clavier : modèle « combobox à choix unique » de l'ARIA.
export default function SortMenu({ label, options, value, onChange }: SortMenuProps) {
    const id = useId();
    const root = useRef<HTMLDivElement>(null);
    const [open, setOpen] = useState(false);
    const selected = Math.max(
        0,
        options.findIndex((option) => option.value === value),
    );
    const [active, setActive] = useState(selected);

    function show(index = selected) {
        setActive(index);
        setOpen(true);
    }

    function choose(index: number) {
        onChange(options[index].value);
        setOpen(false);
    }

    function move(index: number) {
        setActive(Math.min(options.length - 1, Math.max(0, index)));
    }

    function onKeyDown(event: KeyboardEvent) {
        const keys: Record<string, () => void> = {
            ArrowDown: () => (open ? move(active + 1) : show()),
            ArrowUp: () => (open ? move(active - 1) : show()),
            Home: () => (open ? move(0) : show(0)),
            End: () => (open ? move(options.length - 1) : show(options.length - 1)),
            Enter: () => (open ? choose(active) : show()),
            " ": () => (open ? choose(active) : show()),
            Escape: () => setOpen(false),
            Tab: () => setOpen(false),
        };
        const action = keys[event.key];
        if (!action || (event.key === "Escape" && !open)) return;
        // Tab garde son effet : le focus quitte le menu, qui se referme.
        if (event.key !== "Tab") event.preventDefault();
        action();
    }

    // Le menu se referme quand le focus sort du composant, par exemple au clic ailleurs.
    function onBlur(event: FocusEvent) {
        if (!root.current?.contains(event.relatedTarget)) setOpen(false);
    }

    return (
        <div className="sort-menu" ref={root} onBlur={onBlur}>
            <button
                type="button"
                role="combobox"
                className="sort-menu-button"
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-controls={`${id}-list`}
                aria-activedescendant={open ? `${id}-${active}` : undefined}
                aria-labelledby={`${id}-label ${id}-value`}
                onClick={() => (open ? setOpen(false) : show())}
                onKeyDown={onKeyDown}
            >
                <span id={`${id}-label`}>{label} :</span>{" "}
                <span id={`${id}-value`}>{options[selected].label}</span>
                <span aria-hidden="true" className="sort-menu-arrow">
                    ▾
                </span>
            </button>
            <ul
                id={`${id}-list`}
                role="listbox"
                aria-labelledby={`${id}-label`}
                hidden={!open}
                className="sort-menu-list"
            >
                {options.map((option, index) => (
                    <li
                        key={option.value}
                        id={`${id}-${index}`}
                        role="option"
                        aria-selected={index === selected}
                        data-active={index === active}
                        // Garde le focus sur le bouton pendant le clic.
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => choose(index)}
                    >
                        {option.label}
                    </li>
                ))}
            </ul>
        </div>
    );
}
