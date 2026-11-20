<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Project setup

```bash
$ npm install
```

## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

## Run tests

```bash
# unit tests
$ npm run test

# e2e tests
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

## Email

`EmailModule` (`src/shared/modules/email`) is global — inject `EmailService` anywhere without importing the module.

| `MAIL_DRIVER`            | Required config                                                         |
| ------------------------ | ----------------------------------------------------------------------- |
| `nodemailer` (default)   | `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, optional `SMTP_USER`/`SMTP_PASSWORD` |
| `sendgrid`               | `SENDGRID_API_KEY`, optional `SENDGRID_API_URL`                          |
| `brevo`                  | `BREVO_API_KEY`, optional `BREVO_API_URL`                                |

`MAIL_DRIVER` is case-insensitive, `smtp` is an alias for `nodemailer`, and a blank value means `nodemailer`. Recipients repeated across to/cc/bcc are sent once. `MAIL_FROM_ADDRESS` / `MAIL_FROM_NAME` set the default sender. An unknown `MAIL_DRIVER` or a missing SendGrid/Brevo key fails at startup. A missing `SMTP_HOST` only logs a warning, so the app still boots, and sends fail until it's set.

```ts
await this.emailService.send({
  to: [{ email: 'a@example.com' }, { email: 'b@example.com', name: 'B' }],
  cc: { email: 'c@example.com' },
  replyTo: { email: 'support@example.com' },
  subject: 'Hello',
  html: '<p>Hello</p>',
  text: 'Hello',
  attachments: [{ filename: 'cv.pdf', content: buffer, contentType: 'application/pdf' }],
});

// Templates live in common.email_templates (managed via /admin/email-templates)
// and are sent by their unique name. They use {{variable}} placeholders; the
// rendered `html` is sanitized with DOMPurify.
await this.emailService.sendTemplate({
  to: { email: 'a@example.com' },
  template: 'welcome',
  variables: { name: 'Tom' },
});
```

If a provider fails, the client gets a generic `503 Failed to send email`. The sanitized reason is logged on the server.

## Candidate documents storage

Candidate resumes, cover letters, certificates and other documents (`/contact-documents`) are **private**. They are stored separately from the public `/uploads` files and are only downloadable by their owner through `GET /contact-documents/:id/download`.

### Local storage (`FILE_UPLOAD_PROVIDER=local`)

Files are written to `FILE_UPLOAD_LOCAL_PRIVATE_PATH` (default `./private-uploads`):

```text
private-uploads/candidates/{contactId}/{resumes|cover-letters|certificates|documents}/{uuid}.{ext}
```

- The app refuses to start if this path is `FILE_UPLOAD_LOCAL_PATH` or inside it (that folder is served publicly).
- Folders are created as needed with mode `0700`, files with `0600`.
- **Production:** set an absolute path on a **persistent volume** and include it in backups. A container's own filesystem loses every candidate document on redeploy. With more than one app instance, local storage is not shared between them; use a shared store instead.
- `/private-uploads/` is git-ignored. Never commit it.

### Cloudinary (`FILE_UPLOAD_PROVIDER=cloudinary`)

Files are uploaded as `authenticated` assets under `candidates/{contactId}/...` and downloaded through a signed URL that expires after 5 minutes.

> **Not yet verified against a real Cloudinary account.** Before enabling it in production, test private upload, download, delete and copy-into-application for PDF, DOCX and PNG with sandbox credentials.

### Cleanup

Nothing is deleted automatically:

- Deleting a document is a soft delete (`auth.contact_documents.deleted_at`). The file stays in storage.
- Replacing a resume keeps the previous one as a non-primary record.
- Applying with a profile document copies it into public `/uploads` as the application's own attachment, so later profile changes never affect submitted applications.
- Hard-deleting a contact cascades its `contact_documents` rows, but not their files.

To find files that are safe to remove, list the soft-deleted records (`SELECT file_url FROM auth.contact_documents WHERE deleted_at IS NOT NULL`) and delete those keys from storage. Then compare the remaining `file_url` values with the files under `private-uploads/candidates/` to find orphans left by deleted contacts.

### Migration rollback

`1794900000000-contact-documents` creates `auth.contact_documents`. Reverting it **drops the table and all document records**; the stored files are left orphaned. Back up the table first:

```bash
pg_dump --table=auth.contact_documents --data-only <database> > contact_documents.sql
```

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ npm install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).

## Migration related instructions

### To generate migrations files:
```bash
npm run migration:generate -- file/name/with/full/path
```

### To run migration in database
```bash
npm run migration:run
```

