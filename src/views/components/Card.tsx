import type { ReactNode } from "react";

type CardProps = {
    title: ReactNode;
    image?: { src: string; alt: string };
    actions?: ReactNode;
    children?: ReactNode;
};

export default function Card({ title, image, actions, children }: CardProps) {
    return (
        <article className="store-card">
            <div className="card-image-container">
                {image && <img className="card-image" src={image.src} alt={image.alt} />}
            </div>
            <div className="card-content">
                <h2 className="card-title">{title}</h2>
            
                {children}
                {actions && <div className="card-actions">{actions}</div>}
            </div>
        </article>
    );
}
