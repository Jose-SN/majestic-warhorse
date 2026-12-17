import { TestBed } from '@angular/core/testing';
import { IModelInfo } from '@shared-ui';
import { COMPONENT_NAME } from '@web-app/constants/popup-constants';
import { DialogService } from './dialog.service';

describe('DialogService', () => {
  let service: DialogService;

  beforeEach(() => {
    service = TestBed.inject(DialogService);
  });

  it('relays an open request to the dialog host', () => {
    const seen: IModelInfo[] = [];
    service.getOpenpopupModelHandle().subscribe((info) => seen.push(info));

    const info = { title: 'Attachment', componentName: COMPONENT_NAME.CONFIRM } as IModelInfo;
    service.openPopupModel(info);

    expect(seen).toEqual([info]);
  });

  it('relays a close request to the dialog host', () => {
    const seen: boolean[] = [];
    service.closePopupModelHandle().subscribe((close) => seen.push(close));

    service.closePopupModel(true);

    expect(seen).toEqual([true]);
  });

  describe('openConfirm', () => {
    it('opens the confirm dialog with the given options and a default title', () => {
      const seen: IModelInfo[] = [];
      service.getOpenpopupModelHandle().subscribe((info) => seen.push(info));

      void service.openConfirm({ message: 'Delete this course?' });

      expect(seen).toHaveLength(1);
      expect(seen[0].componentName).toBe(COMPONENT_NAME.CONFIRM);
      expect(seen[0].title).toBe('Please confirm');
      expect(seen[0].data).toEqual({ message: 'Delete this course?' });
    });

    it('uses the title from the options when given', () => {
      const seen: IModelInfo[] = [];
      service.getOpenpopupModelHandle().subscribe((info) => seen.push(info));

      void service.openConfirm({ title: 'Remove student', message: 'Sure?' });

      expect(seen[0].title).toBe('Remove student');
    });

    it('resolves with the choice passed to settleConfirm', async () => {
      const answer = service.openConfirm({ message: 'Go on?' });
      service.settleConfirm(true);
      await expect(answer).resolves.toBe(true);
    });

    it('settles only once, so a second settle cannot flip the answer', async () => {
      const answer = service.openConfirm({ message: 'Go on?' });
      service.settleConfirm(true);
      service.settleConfirm(false);
      await expect(answer).resolves.toBe(true);
    });

    it('resolves a dialog that is still pending with false when a new one opens', async () => {
      const first = service.openConfirm({ message: 'First?' });
      const second = service.openConfirm({ message: 'Second?' });

      await expect(first).resolves.toBe(false);

      service.settleConfirm(true);
      await expect(second).resolves.toBe(true);
    });
  });
});
