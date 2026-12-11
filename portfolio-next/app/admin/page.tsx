import Link from "next/link";
import type { Metadata } from "next";
import { getExperience, getExperienceItem, getMeta, getProject, getProjects } from "@/lib/db";
import { isAdmin } from "@/lib/session";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Tabs } from "@/components/admin/Tabs";
import {
  changePassword, deleteExperience, deleteProject, login, logout,
  saveBio, saveExperience, saveProject, syncGithub,
} from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Portfolio admin", robots: { index: false } };

type Search = { tab?: string; edit?: string; editExp?: string };

export default async function AdminPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const signedIn = await isAdmin();

  return (
    <>
      <header className="top-nav">
        <div className="container nav-inner">
          <Link href="/" className="brand-logo">
            <span className="brand-dot" /> ← Back to portfolio
          </Link>
          {signedIn && (
            <form action={logout}>
              <button type="submit" className="btn btn-outline btn-sm">Sign out</button>
            </form>
          )}
        </div>
      </header>

      <main className="container admin-container">
        {signedIn ? <Dashboard sp={sp} /> : <Login />}
      </main>
    </>
  );
}

function Login() {
  return (
    <section className="module login-card">
      <h2>Admin sign in</h2>
      <p className="card-subtitle">Sign in to manage projects, experience and profile details.</p>
      <ActionForm action={login}>
        <label>Username
          <input type="text" name="username" required autoFocus autoComplete="username" />
        </label>
        <label>Password
          <input type="password" name="password" required autoComplete="current-password" />
        </label>
        <SubmitButton>Sign in</SubmitButton>
      </ActionForm>
    </section>
  );
}

function Dashboard({ sp }: { sp: Search }) {
  const meta = getMeta();
  const projects = getProjects();
  const experiences = getExperience();
  const editProject = sp.edit ? getProject(Number(sp.edit)) : undefined;
  const editExp = sp.editExp ? getExperienceItem(Number(sp.editExp)) : undefined;
  const initial = editProject ? "projects" : editExp ? "experience" : sp.tab || "projects";

  const projectsPanel = (
    <>
      <section className="module" style={{ marginBottom: 24 }}>
        <h2>{editProject ? `Editing: ${editProject.title}` : "Add a project"}</h2>
        <ActionForm action={saveProject} resetOnSuccess={!editProject} key={editProject?.id ?? "new-project"}>
          <input type="hidden" name="project_id" value={editProject?.id ?? 0} />
          <div className="form-row-2">
            <label>Title
              <input type="text" name="title" defaultValue={editProject?.title ?? ""} required />
            </label>
            <label>Sort order (lower shows first)
              <input type="number" name="sort_order" defaultValue={editProject?.sort_order ?? 1} />
            </label>
          </div>
          <div className="form-row-2">
            <label>Subtitle (shown on the card)
              <input type="text" name="subtitle" defaultValue={editProject?.subtitle ?? ""} required />
            </label>
            <label>Tags, comma separated
              <input type="text" name="tags" defaultValue={editProject?.tags ?? ""} placeholder="Java, Swing, Cellular Automata" />
            </label>
          </div>
          <div className="form-row-2">
            <label>Demo embed URL (blank if none)
              <input type="text" name="embed_url" defaultValue={editProject?.embed_url ?? ""} placeholder="/embeds/falling-sand/index.html" />
            </label>
            <label>GitHub repository URL
              <input type="text" name="github_url" defaultValue={editProject?.github_url ?? ""} placeholder="https://github.com/Nico-Carlson/..." />
            </label>
          </div>
          <label>Details (shown in the overlay sidebar)
            <textarea name="description" rows={5} defaultValue={editProject?.description ?? ""} />
          </label>
          <div className="action-bar">
            <SubmitButton>{editProject ? "Save changes" : "Add project"}</SubmitButton>
            {editProject && <Link href="/admin?tab=projects" className="btn btn-outline">Cancel</Link>}
          </div>
        </ActionForm>
      </section>

      <section className="module">
        <h2>Projects</h2>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>Order</th><th>Title</th><th>Embed</th><th>Repo</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {projects.map((p) => (
                <tr key={p.id}>
                  <td>{p.sort_order}</td>
                  <td><strong>{p.title}</strong><br /><small>{p.tags}</small></td>
                  <td><code>{p.embed_url || "—"}</code></td>
                  <td>{p.github_url && <a href={p.github_url} target="_blank" rel="noopener noreferrer">Repo ↗</a>}</td>
                  <td className="table-actions">
                    <Link href={`/admin?edit=${p.id}`} className="btn btn-outline btn-sm">Edit</Link>
                    <ActionForm action={deleteProject} className="inline-form" quiet confirmMessage={`Delete “${p.title}”?`}>
                      <input type="hidden" name="project_id" value={p.id} />
                      <SubmitButton className="btn btn-danger btn-sm">Delete</SubmitButton>
                    </ActionForm>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );

  const experiencePanel = (
    <>
      <section className="module" style={{ marginBottom: 24 }}>
        <h2>{editExp ? `Editing: ${editExp.role}` : "Add experience"}</h2>
        <ActionForm action={saveExperience} resetOnSuccess={!editExp} key={editExp?.id ?? "new-exp"}>
          <input type="hidden" name="experience_id" value={editExp?.id ?? 0} />
          <div className="form-row-2">
            <label>Role
              <input type="text" name="role" defaultValue={editExp?.role ?? ""} required />
            </label>
            <label>Organization
              <input type="text" name="organization" defaultValue={editExp?.organization ?? ""} required />
            </label>
          </div>
          <div className="form-row-2">
            <label>Period
              <input type="text" name="period" defaultValue={editExp?.period ?? ""} placeholder="2026 – Present" required />
            </label>
            <label>Sort order (lower shows first)
              <input type="number" name="sort_order" defaultValue={editExp?.sort_order ?? 1} />
            </label>
          </div>
          <label>Details (one bullet per line)
            <textarea name="details" rows={5} defaultValue={editExp?.details ?? ""} />
          </label>
          <div className="action-bar">
            <SubmitButton>{editExp ? "Save changes" : "Add experience"}</SubmitButton>
            {editExp && <Link href="/admin?tab=experience" className="btn btn-outline">Cancel</Link>}
          </div>
        </ActionForm>
      </section>

      <section className="module">
        <h2>Experience</h2>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>Order</th><th>Role</th><th>Period</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {experiences.map((x) => (
                <tr key={x.id}>
                  <td>{x.sort_order}</td>
                  <td><strong>{x.role}</strong><br /><small>{x.organization}</small></td>
                  <td>{x.period}</td>
                  <td className="table-actions">
                    <Link href={`/admin?editExp=${x.id}`} className="btn btn-outline btn-sm">Edit</Link>
                    <ActionForm action={deleteExperience} className="inline-form" quiet confirmMessage={`Delete “${x.role}”?`}>
                      <input type="hidden" name="experience_id" value={x.id} />
                      <SubmitButton className="btn btn-danger btn-sm">Delete</SubmitButton>
                    </ActionForm>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );

  const bioPanel = (
    <section className="module">
      <h2>Bio & profile</h2>
      <ActionForm action={saveBio} encType="multipart/form-data">
        <div className="form-row-2">
          <label>Full name<input type="text" name="name" defaultValue={meta.name ?? ""} required /></label>
          <label>Headline<input type="text" name="headline" defaultValue={meta.headline ?? ""} /></label>
        </div>
        <div className="form-row-2">
          <label>Location<input type="text" name="location" defaultValue={meta.location ?? ""} /></label>
          <label>Email<input type="email" name="email" defaultValue={meta.email ?? ""} /></label>
        </div>
        <label>Bio
          <textarea name="bio" rows={4} defaultValue={meta.bio ?? ""} />
        </label>
        <div className="form-row-2">
          <label>Upload profile image (JPG, PNG, WebP, up to 4 MB)
            <input type="file" name="avatar_file" accept="image/jpeg,image/png,image/webp" />
          </label>
          <label>Or image path / URL
            <input type="text" name="avatar_url_text" defaultValue={meta.avatar_url ?? ""} placeholder="/uploads/avatar.jpg" />
          </label>
        </div>
        <div className="form-row-2">
          <label>GitHub URL<input type="text" name="github" defaultValue={meta.github ?? ""} /></label>
          <label>LinkedIn URL<input type="text" name="linkedin" defaultValue={meta.linkedin ?? ""} /></label>
        </div>
        <label>Languages<input type="text" name="lang_list" defaultValue={meta.lang_list ?? ""} /></label>
        <label>Databases & tools<input type="text" name="tools_list" defaultValue={meta.tools_list ?? ""} /></label>
        <label>Platforms & systems<input type="text" name="sys_list" defaultValue={meta.sys_list ?? ""} /></label>
        <label>Education<input type="text" name="education" defaultValue={meta.education ?? ""} /></label>
        <label>Certifications<input type="text" name="certs" defaultValue={meta.certs ?? ""} /></label>
        <SubmitButton>Save bio & stack</SubmitButton>
      </ActionForm>
    </section>
  );

  const settingsPanel = (
    <div className="admin-grid">
      <section className="module">
        <h3>Import repositories from GitHub</h3>
        <p className="card-subtitle">Adds public, non-fork repos that aren’t already in your project list.</p>
        <ActionForm action={syncGithub}>
          <label>GitHub username
            <input type="text" name="gh_username" defaultValue="Nico-Carlson" required />
          </label>
          <SubmitButton>Import repos</SubmitButton>
        </ActionForm>
      </section>
      <section className="module">
        <h3>Change admin password</h3>
        <ActionForm action={changePassword} resetOnSuccess>
          <label>Current password
            <input type="password" name="current_password" required autoComplete="current-password" />
          </label>
          <label>New password (10+ characters)
            <input type="password" name="new_password" minLength={10} required autoComplete="new-password" />
          </label>
          <SubmitButton className="btn btn-outline">Update password</SubmitButton>
        </ActionForm>
      </section>
    </div>
  );

  return (
    <Tabs
      initial={initial}
      tabs={[
        { id: "projects", label: `Projects (${projects.length})`, panel: projectsPanel },
        { id: "experience", label: `Experience (${experiences.length})`, panel: experiencePanel },
        { id: "bio", label: "Bio & tech stack", panel: bioPanel },
        { id: "settings", label: "Import & security", panel: settingsPanel },
      ]}
    />
  );
}
