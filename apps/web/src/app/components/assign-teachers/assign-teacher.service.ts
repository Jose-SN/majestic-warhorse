import { SessionFacade } from '@web-app/store/session/session.facade';
import { Injectable } from '@angular/core';
import { tap } from 'rxjs';
import { CommonService } from '@web-app/shared/services/common.service';
import { TeacherStudentMapFacade } from '@web-app/store/teacher-student-map/teacher-student-map.facade';
import { TeacherStudentsApiService } from '@web-app/services/api-service/teacher-students-api.service';

export interface StudentAssignment {
  teacher_id: string;
  student_ids: string[];
  unassign_student_ids?: string[];
}

export interface TeacherAssignment {
  student_id: string;
  teacher_ids: string[];
}

@Injectable({
  providedIn: 'root',
})
export class AssignTeacherService {
  constructor(
    private session: SessionFacade,
    private api: TeacherStudentsApiService,
    private commonService: CommonService,
    private teacherStudentMap: TeacherStudentMapFacade
  ) {}

  private getAssignmentContext() {
    return {
      organization_id:
        this.session.organizationId() ||
        this.commonService.loginedUserInfo?.organization_id ||
        '',
      assigned_by: this.commonService.loginedUserInfo?.id || '',
    };
  }

  /** The mapping changed: mark it stale so the next read re-fetches. */
  private invalidateMap<T>() {
    return tap<T>(() => this.teacherStudentMap.invalidate());
  }

  public assignTeachersToStudent(assignments: TeacherAssignment[]) {
    const ctx = this.getAssignmentContext();
    return this.api
      .assignTeachers({
        organization_id: ctx.organization_id,
        assigned_by: ctx.assigned_by,
        assignments,
      })
      .pipe(this.invalidateMap());
  }

  public unassignTeachersFromStudent(payload: {
    student_id: string;
    unassign_teacher_ids: string[];
  }) {
    const orgId = this.getAssignmentContext().organization_id;
    return this.api
      .unassignTeachers({ ...payload, organization_id: orgId })
      .pipe(this.invalidateMap());
  }

  public getAssignedTeachers(studentId: string, organizationId?: string) {
    const orgId = organizationId || this.session.organizationId() || '';
    return this.api.getTeachersOfStudent(studentId, orgId);
  }

  public getAssignedStudents(teacherId: string, organizationId?: string) {
    const orgId = organizationId || this.session.organizationId() || '';
    return this.api.getStudentsOfTeacher(teacherId, orgId);
  }

  public assignStudentsToTeacher(assignments: StudentAssignment[]) {
    const ctx = this.getAssignmentContext();
    return this.api
      .assignStudents({
        organization_id: ctx.organization_id,
        assigned_by: ctx.assigned_by,
        assignments: assignments.map(({ teacher_id, student_ids }) => ({
          teacher_id,
          student_ids,
        })),
      })
      .pipe(this.invalidateMap());
  }

  public unassignStudentsFromTeacher(payload: {
    teacher_id: string;
    unassign_student_ids: string[];
  }) {
    const orgId = this.getAssignmentContext().organization_id;
    return this.api
      .unassignStudents({ ...payload, organization_id: orgId })
      .pipe(this.invalidateMap());
  }

  public getAllTeacherStudentRelationships() {
    return this.api.getAllRelationships();
  }
}
