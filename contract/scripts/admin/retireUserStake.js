require("dotenv").config();
const poolContractInfo = require("../../artifacts/contracts/cspace/PoSPool.sol/PoSPool.json");
const { InitializeMethodData } = require('../../utils/index.js');
const {conflux, format} = require("../deploy/conflux");

const poolContract = conflux.Contract({
    abi: poolContractInfo.abi,
    address: process.env.POS_POOL,
});

async function main() {
    await unlockUserVotes();
}

main().catch((error) => {
    console.error(error);
});

function posUnlockBlockNumberToPow(
    currentPosBlockNumber,
    unlockPosBlockNumber,
    currentPowBlockNumber
) {
    if (currentPosBlockNumber >= unlockPosBlockNumber) {
        return currentPowBlockNumber;
    }
    return (
        currentPowBlockNumber +
        (unlockPosBlockNumber - currentPosBlockNumber) * 60 * 2
    );
}

async function unlockUserVotes() {
    let posAddress = await poolContract.posAddress();
    posAddress = format.hex(posAddress);

    const posAccount = await conflux.pos.getAccount(posAddress);

    // 获取posAccount的相关信息
    const forceRetired = posAccount.status.forceRetired;
    const outQueue = posAccount.status.outQueue;

    console.log('forceRetired', forceRetired);
    console.log('outQueue', outQueue);

    const posStatus = await conflux.pos.getStatus();
    const powStatus = await conflux.cfx.getStatus();

    const lastOutQueue = outQueue[outQueue.length - 1];

    const unlockBlockNumber = posUnlockBlockNumberToPow(
        posStatus.latestCommitted,
        lastOutQueue.endBlockNumber,
        powStatus.blockNumber
    );

    console.log(`unlockBlockNumber: ${unlockBlockNumber}`);

    // 1. 获取 staker 数
    const stakerNumber = await poolContract.stakerNumber();

    console.log(`stakerNumber: ${stakerNumber}`);

    // 2. 获取所有 staker
    for (let i = 0; i < stakerNumber; i++) {
        const staker = await poolContract.stakerAddress(i);
        console.log(`staker: ${staker}`);
    }
}