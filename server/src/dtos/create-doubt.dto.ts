export class CreateDoubtDto {
  title: string;
  description: string;
  subject: "Maths" | "Science" | "English" | "Social Science";
  createdBy: string;
}
