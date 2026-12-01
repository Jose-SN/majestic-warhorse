import { ChangeDetectionStrategy, Component, AfterViewInit } from '@angular/core';
import { PARTICLES_JSON } from 'src/app/particles/particles-json';

/* eslint-disable @typescript-eslint/no-explicit-any */

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-particle',
  imports: [],
  templateUrl: './particle.component.html',
  styleUrl: './particle.component.scss',
})
export class ParticleComponent implements AfterViewInit {
  async ngAfterViewInit(): Promise<void> {
    // Lazy-load particles.js only when the background actually renders,
    // so it stays out of the initial bundle (it's not needed app-wide).
    await import('particles.js');
    (window as any).particlesJS('particles-js', PARTICLES_JSON);
  }
}
