import { isSet } from "util/types";
import { UserService } from "../services/UserService.ts";

export class UserController {
    private userService: UserService = new UserService();

    register(params: any) {
        this.userService.findUserByEmail(params.email);

        if (!isSet(params.username) || !isSet(params.email)) {
        }
    }
}
