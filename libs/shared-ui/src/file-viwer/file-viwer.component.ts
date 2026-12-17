import { ChangeDetectionStrategy, Component, input, OnInit } from '@angular/core';
import { IModelInfo } from '../common-dialog/model/popupmodel';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-file-viwer',
  imports: [],
  templateUrl: './file-viwer.component.html',
  styleUrl: './file-viwer.component.scss',
})
export class FileViwerComponent implements OnInit {
  readonly popupModelInfo = input<IModelInfo>({} as IModelInfo);
  public urlSafe!: SafeResourceUrl;
  constructor(private sanitizer: DomSanitizer) {}
  ngOnInit() {
    const popupModelInfo = this.popupModelInfo();
    if (popupModelInfo.url) {
      const supportedExtensions = ['doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx'];
      const fileExtension = popupModelInfo.url.split('.').pop()?.toLowerCase();
      if (fileExtension && supportedExtensions.includes(fileExtension)) {
        this.urlSafe = this.sanitizer.bypassSecurityTrustResourceUrl(
          `https://view.officeapps.live.com/op/embed.aspx?src=${popupModelInfo.url}`
        );
      } else {
        this.urlSafe = this.sanitizer.bypassSecurityTrustResourceUrl(popupModelInfo.url);
      }
    }
  }
}
