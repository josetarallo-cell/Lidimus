<template>
  <nav class="admin-nav" aria-label="Seções administrativas">
    <NuxtLink to="/admin/clientes" class="admin-nav-link" active-class="admin-nav-link--ativa">Clientes</NuxtLink>
    <NuxtLink to="/admin/faturamento" class="admin-nav-link" active-class="admin-nav-link--ativa">Faturamento</NuxtLink>
    <NuxtLink to="/admin/custos" class="admin-nav-link" active-class="admin-nav-link--ativa">Custos</NuxtLink>
    <NuxtLink to="/admin/queues" class="admin-nav-link" active-class="admin-nav-link--ativa">Filas</NuxtLink>
    <NuxtLink to="/admin/feedback" class="admin-nav-link" active-class="admin-nav-link--ativa">Feedback</NuxtLink>
  </nav>
</template>

<style scoped>
/* No celular as abas rolam na horizontal em vez de quebrar a linha: cinco
   abas da conta não cabem em 390px. */
.admin-nav {
  display: flex;
  gap: var(--espaco-6);
  border-bottom: 1px solid var(--linha);
  margin-bottom: var(--espaco-6);
  overflow-x: auto;
  scrollbar-width: none;
}
.admin-nav-link {
  color: var(--texto-suave);
  text-decoration: none;
  font-size: 0.9375rem;
  font-weight: 500;
  padding: 10px 0 12px;
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
  white-space: nowrap;
  transition: color var(--ld-dur-estado) var(--ld-ease);
}
.admin-nav-link:hover {
  color: var(--texto);
}
.admin-nav-link--ativa {
  color: var(--texto);
  font-weight: 600;
  border-bottom-color: var(--petroleo);
}
</style>
