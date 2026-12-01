import { ChangeDetectionStrategy, Component, OnChanges, SimpleChanges, input, viewChild, output } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { CourseUploadComponent } from 'src/app/pages/course-upload/course-upload.component';
import { ICourseList } from 'src/app/pages/courses/modal/course-list';
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-common-slider',
  imports: [FormsModule, CourseUploadComponent],
  templateUrl: './common-slider.component.html',
  styleUrl: './common-slider.component.scss',
})
export class CommonSliderComponent implements OnChanges {
  readonly courseData = input<ICourseList | null>(null);
  readonly removeClass = output<void>();
  readonly courseUploadComponent = viewChild.required(CourseUploadComponent);

  ngOnChanges(changes: SimpleChanges): void {
    const courseDataValue = this.courseData();
    if (changes['courseData'] && courseDataValue) {
      // Store courseData in a local variable to preserve type narrowing
      const courseData = courseDataValue;
      // Use setTimeout to ensure ViewChild is initialized
      setTimeout(() => {
        const courseUploadComponent = this.courseUploadComponent();
        if (courseUploadComponent && courseData) {
          courseUploadComponent.handleCourseEdit(courseData);
        }
      }, 0);
    }
  }

  sliderRemoveAction(): void {
    this.removeClass.emit();
    this.courseUploadComponent().clearPage();
  }
}
