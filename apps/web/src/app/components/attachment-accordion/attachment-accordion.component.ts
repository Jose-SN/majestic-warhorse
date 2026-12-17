import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { COMPONENT_NAME } from '@web-app/constants/popup-constants';
import { IAttachmentObjectInfo } from '@shared-services';
import { DialogService } from '@web-app/shared/services/dialog.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-attachment-accordion',
  imports: [],
  templateUrl: './attachment-accordion.component.html',
  styleUrl: './attachment-accordion.component.scss',
})
export class AttachmentAccordionComponent {
  readonly attachmentList = input<IAttachmentObjectInfo[]>([]);
  toggleAccordian(event: any, index: any) {
    const element = event.target;
    element.classList.toggle('active');
    const panel = element.nextElementSibling;
    if (panel.style.maxHeight) {
      panel.style.maxHeight = null;
    } else {
      panel.style.maxHeight = panel.scrollHeight + 'px';
    }
  }
  constructor(private dialog: DialogService) {}
  previewDocument(attachment: IAttachmentObjectInfo) {
    this.dialog.openPopupModel({
      data: attachment,
      title: attachment.name,
      fileType: 'ATTACHMENT',
      url: attachment.fileURL,
      componentName: COMPONENT_NAME.FILE_VIEWER,
    });
  }
}
