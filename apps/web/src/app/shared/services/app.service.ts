import { Injectable } from '@angular/core';
import { injectEnvironment } from '@shared-services';

@Injectable({
  providedIn: 'root'
})
export class AppService {
  private readonly environment = injectEnvironment();

  constructor() { }
  getAppVersion() { return this.environment.appVersion; }
}
