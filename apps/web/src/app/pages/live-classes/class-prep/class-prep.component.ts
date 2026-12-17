import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ILiveClass, ILiveClassResource } from '@web-app/services/api-service/live-classes-api.service';
import { safeLink } from '../live-classes.view-model';

/** Resources of the featured class, to look at before joining. */
@Component({
  selector: 'app-class-prep',
  templateUrl: './class-prep.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class ClassPrepComponent {
  readonly liveClass = input<ILiveClass | null>(null);
  readonly resources = input<ILiveClassResource[]>([]);

  readonly links = computed(() => this.resources().filter((resource) => safeLink(resource.url)));
}
