<template>
    <button type="button" class="language_btn" @click="showHelp = true">?</button>
    
    <div v-if="showHelp" class="help-sheet">
        <button type="button" class="exit-button" @click="showHelp = false">x</button>
        <h2> {{uiLabels.helpTitle }} </h2>
        <p> {{uiLabels.helpText1 }} </p>
        <p> {{uiLabels.helpText2 }} </p>
        <p> {{uiLabels.helpText3 }} </p>
        <p> {{uiLabels.helpText4 }} </p>
    </div>
</template>

<script>
export default {
    name: 'HelpButton',
    props: {
        uiLabels: Object
},
    data:
    function () {
        return {
            showHelp: false
        };
    }
};

</script>

<style scoped>
.help-sheet {
    position: fixed;
    inset: 8%;
    z-index: 1000;
    padding: 24px;
    overflow-y: auto;
    background: #ffddce;
    border-radius: var(--radius-card);
}
</style>