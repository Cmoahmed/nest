var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Catch, HttpException } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
let HttpErrorFilter = class HttpErrorFilter {
    adapter;
    constructor(adapter) {
        this.adapter = adapter;
    }
    catch(error, host) {
        const http = host.switchToHttp();
        const status = error instanceof HttpException ? error.getStatus() : 500;
        let message = 'Internal server error';
        // Parser errors can contain raw JSON, and Nest's 404 includes the request URL.
        if (status === 503)
            message = 'Database unavailable';
        else if (status === 404)
            message = 'Route not found';
        else if (error instanceof HttpException && status < 500) {
            message = error.cause ? 'Invalid request' : error.message;
        }
        this.adapter.httpAdapter.reply(http.getResponse(), { statusCode: status, message }, status);
    }
};
HttpErrorFilter = __decorate([
    Catch(),
    __metadata("design:paramtypes", [HttpAdapterHost])
], HttpErrorFilter);
export { HttpErrorFilter };
