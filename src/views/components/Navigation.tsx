type NavigationItem<T extends string> = {
    id: T;
    label: string;
};

type NavigationProps<T extends string> = {
    current: T;
    items: NavigationItem<T>[];
    onNavigate: (id: T) => void;
};

export default function Navigation<T extends string>({
    current,
    items,
    onNavigate,
}: NavigationProps<T>) {
    return (
        <nav>
            {items.map((item) => (
                <button
                    key={item.id}
                    type="button"
                    aria-current={item.id === current ? "page" : undefined}
                    onClick={() => onNavigate(item.id)}
                >
                    {item.label}
                </button>
            ))}
        </nav>
    );
}
