export class Router {
    private routes: Array<Object> = [];

    addRoute(method: string, path: string, controller: any): void {
        this.routes.push({
            'method': method,
            'path': path,
            'controller': controller
        });
    }

    post(path: string, controller: any): void {
        this.addRoute('POST', path, controller);
    }

    get(path: string, controller: any): void {
        this.addRoute('GET', path, controller);
    }

    put(path: string, controller: any): void {
        this.addRoute('PUT', path, controller);
    }

    delete(path: string, controller: any): void {
        this.addRoute('DELETE', path, controller);
    }
}