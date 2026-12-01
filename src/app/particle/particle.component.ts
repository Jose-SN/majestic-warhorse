import { ChangeDetectionStrategy, Component, AfterViewInit } from '@angular/core';
import { PARTICLES_JSON } from 'src/app/particles/particles-json';

PARTICLES_JSON;
/* eslint-disable @typescript-eslint/no-explicit-any */
declare let particlesJS: any;
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'app-particle',
    imports: [],
    templateUrl: './particle.component.html',
    styleUrl: './particle.component.scss'
})
export class ParticleComponent implements AfterViewInit {
  ngAfterViewInit() {
    particlesJS('particles-js', PARTICLES_JSON);
  }
}
