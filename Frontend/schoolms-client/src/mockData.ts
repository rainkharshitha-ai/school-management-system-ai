export interface SchoolClass {
    id: string;
    name: string;
    section: string;
}

export interface Student {
    id: string;
    admissionNumber: string;
    firstName: string;
    lastName: string;
    classId: string;
}

export interface Teacher {
    id: string;
    employeeNumber: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    subjects: string;
}

export interface Parent {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    children: string;
}

export const classes: SchoolClass[] = [];

export function classLabel(id: string): string {
    const c = classes.find((x) => x.id === id);
    return c ? `${c.name} - ${c.section}` : '-';
}

export const students: Student[] = [];

export const teachers: Teacher[] = [];

export const parents: Parent[] = [];
