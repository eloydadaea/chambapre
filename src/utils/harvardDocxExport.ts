import type { HarvardResume } from '../types/cv';

/**
 * Exporta el CV en Formato Harvard a un archivo .docx editable.
 * Importa la librería `docx` de forma dinámica para no inflar el bundle inicial.
 */
export async function exportHarvardResumeToDocx(resume: HarvardResume): Promise<void> {
  const { AlignmentType, BorderStyle, Document, Packer, Paragraph, TextRun } = await import('docx');

  const sectionHeading = (title: string) =>
    new Paragraph({
      spacing: { before: 220, after: 80 },
      border: {
        bottom: {
          color: '444444',
          space: 2,
          style: BorderStyle.SINGLE,
          size: 6,
        },
      },
      children: [
        new TextRun({
          text: title.toUpperCase(),
          bold: true,
          size: 20, // 10pt
          font: 'Georgia',
          color: '111111',
        }),
      ],
    });

  const children: InstanceType<typeof Paragraph>[] = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: resume.fullName.toUpperCase(),
          bold: true,
          size: 32, // 16pt
          font: 'Georgia',
          color: '111111',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 180 },
      border: {
        bottom: {
          color: '111111',
          space: 4,
          style: BorderStyle.SINGLE,
          size: 8,
        },
      },
      children: [
        new TextRun({
          text: resume.contactLine,
          size: 18, // 9pt
          font: 'Calibri',
          color: '333333',
        }),
      ],
    }),
  ];

  if (resume.summary) {
    children.push(
      sectionHeading('Perfil Profesional'),
      new Paragraph({
        spacing: { after: 100 },
        children: [
          new TextRun({
            text: resume.summary,
            size: 20,
            font: 'Georgia',
          }),
        ],
      })
    );
  }

  if (resume.education.length > 0) {
    children.push(sectionHeading('Educación'));
    for (const edu of resume.education) {
      children.push(
        new Paragraph({
          spacing: { before: 80, after: 20 },
          children: [
            new TextRun({ text: edu.institution, bold: true, size: 21, font: 'Georgia' }),
            ...(edu.period
              ? [new TextRun({ text: `   |   ${edu.period}`, size: 18, font: 'Georgia', color: '444444' })]
              : []),
          ],
        }),
        new Paragraph({
          spacing: { after: 40 },
          children: [new TextRun({ text: edu.degree, italics: true, size: 20, font: 'Georgia' })],
        })
      );
      for (const detail of edu.details) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 30 },
            children: [new TextRun({ text: detail, size: 19, font: 'Georgia' })],
          })
        );
      }
    }
  }

  if (resume.experience.length > 0) {
    children.push(sectionHeading('Experiencia'));
    for (const exp of resume.experience) {
      children.push(
        new Paragraph({
          spacing: { before: 80, after: 20 },
          children: [
            new TextRun({ text: exp.organization, bold: true, size: 21, font: 'Georgia' }),
            ...(exp.period
              ? [new TextRun({ text: `   |   ${exp.period}`, size: 18, font: 'Georgia', color: '444444' })]
              : []),
          ],
        }),
        new Paragraph({
          spacing: { after: 40 },
          children: [new TextRun({ text: exp.role, italics: true, size: 20, font: 'Georgia' })],
        })
      );
      for (const bullet of exp.bullets) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 35 },
            children: [new TextRun({ text: bullet, size: 19, font: 'Georgia' })],
          })
        );
      }
    }
  }

  if (resume.projects.length > 0) {
    children.push(sectionHeading('Proyectos y Actividades Extracurriculares'));
    for (const proj of resume.projects) {
      children.push(
        new Paragraph({
          spacing: { before: 80, after: 20 },
          children: [
            new TextRun({ text: proj.organization, bold: true, size: 21, font: 'Georgia' }),
            ...(proj.period
              ? [new TextRun({ text: `   |   ${proj.period}`, size: 18, font: 'Georgia', color: '444444' })]
              : []),
          ],
        }),
        new Paragraph({
          spacing: { after: 40 },
          children: [new TextRun({ text: proj.role, italics: true, size: 20, font: 'Georgia' })],
        })
      );
      for (const bullet of proj.bullets) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 35 },
            children: [new TextRun({ text: bullet, size: 19, font: 'Georgia' })],
          })
        );
      }
    }
  }

  if (resume.skills.length > 0 || resume.languages.length > 0) {
    children.push(sectionHeading('Habilidades e Idiomas'));
    if (resume.skills.length > 0) {
      children.push(
        new Paragraph({
          spacing: { after: 40 },
          children: [
            new TextRun({ text: 'Habilidades técnicas: ', bold: true, size: 19, font: 'Georgia' }),
            new TextRun({ text: resume.skills.join(', '), size: 19, font: 'Georgia' }),
          ],
        })
      );
    }
    if (resume.languages.length > 0) {
      children.push(
        new Paragraph({
          spacing: { after: 40 },
          children: [
            new TextRun({ text: 'Idiomas: ', bold: true, size: 19, font: 'Georgia' }),
            new TextRun({ text: resume.languages.join(', '), size: 19, font: 'Georgia' }),
          ],
        })
      );
    }
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 720,
              right: 840,
              bottom: 720,
              left: 840,
            },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = resume.fullName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  a.href = url;
  a.download = `cv-harvard-${safeName || 'chambapre'}.docx`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
