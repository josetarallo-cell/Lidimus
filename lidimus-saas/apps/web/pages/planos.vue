<script setup lang="ts">
// /planos: página só com os planos (20/12/2026), para o botão "Planos" da tela
// de entrar levar direto a eles, sem a apresentação inteira no caminho.
//
// É a própria apresentação (/conheca) em modo "planos": topo, seção de planos
// (com a faixa de Membros Fundadores e o comparativo) e rodapé. Mudou um
// plano ou um preço lá, mudou aqui.
import Conheca from './conheca.vue'

definePageMeta({ layout: false })
</script>

<template>
  <Conheca modo="planos" />
</template>
