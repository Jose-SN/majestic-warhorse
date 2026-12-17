import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { PARTICLES_JSON } from '@web-app/particles/particles-json';
import { ParticleComponent } from './particle.component';

const particlesJS = vi.fn();

vi.mock('particles.js', () => ({}));

describe('ParticleComponent', () => {
  let fixture: ComponentFixture<ParticleComponent>;

  beforeEach(async () => {
    particlesJS.mockClear();
    vi.stubGlobal('particlesJS', particlesJS);

    await TestBed.configureTestingModule({
      imports: [ParticleComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ParticleComponent);
  });

  it('should create', () => {
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('lazy-loads particles.js and initializes the canvas when still mounted', async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    await vi.waitFor(() => expect(particlesJS).toHaveBeenCalledTimes(1));
    expect(particlesJS).toHaveBeenCalledWith('particles-js', PARTICLES_JSON);
  });
});