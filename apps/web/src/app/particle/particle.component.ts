import { ChangeDetectionStrategy, Component, AfterViewInit, ElementRef, inject } from '@angular/core';
import { PARTICLES_JSON } from '@web-app/particles/particles-json';

/* eslint-disable @typescript-eslint/no-explicit-any */

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-particle',
  imports: [],
  templateUrl: './particle.component.html',
  styleUrl: './particle.component.scss',
})
export class ParticleComponent implements AfterViewInit {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  async ngAfterViewInit(): Promise<void> {
    // Lazy-load particles.js only when the background actually renders.
    // Do not add particles.js to angular.json `scripts` — dynamic import registers
    // `window.particlesJS` and keeps auth décor out of the main bundle.
    await import('particles.js');
    // The route can change while the library loads; the canvas target is gone by then.
    if (!this.host.nativeElement.isConnected) return;
    (window as any).particlesJS('particles-js', PARTICLES_JSON);
  }
}
