<script setup lang="ts">
// O formulário mora em components/FormularioEntrar.vue, compartilhado com a raiz
// (pages/index.vue). Esta rota continua existindo para os links com ?redirect
// (middleware, convite) e para a volta do Google com ?erro=google.
definePageMeta({ layout: false })

useHead({ title: 'Entrar — Lidimus' })
</script>

<template>
  <AuthMoldura largura="24rem">
    <FormularioEntrar />
  </AuthMoldura>
</template>
