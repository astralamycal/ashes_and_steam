import type { ReactNode } from "react";

type CardProps = {
    title: ReactNode;
    image?: { src: string; alt: string };
    actions?: ReactNode;
    children?: ReactNode;
};

export default function Card({ title, image, actions, children }: CardProps) {
    return (
        <article className="card">
            {image && <img className="card-image" src={image.src} alt={image.alt} />}
            <h2 className="card-title">{title}</h2>
            {children}
            {actions && <div className="card-actions">{actions}</div>}
        </article>
    );
}
